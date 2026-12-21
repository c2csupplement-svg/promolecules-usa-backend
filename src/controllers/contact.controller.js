import Contact from "../models/contact.model.js";

export const sendEnquire = async (req, res) => {
    try {
        const { name, contact, email, message } = req.body;

        if (!name?.trim() || !contact?.trim() || !email?.trim()) {
            return res.status(400).json({ success: false, message: "Send vlaue of required field." });
        }

        const enquire = await Contact.create({
            name: name?.trim(),
            contact: contact?.trim(),
            email: email?.trim(),
            message: message ?? "",
            status: "processing"
        });

        return res.status(200).json({ success: false, message: "Enquire send successfully." });
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message })
    }
}

export const getEnquire = async (req, res) => {
    try {
        const { page = 1,
            limit = 10,
            search = ""} = req.body;

            const currentPage = Math.max(1, Number(page) || 1);
            const perPage = Math.max(1, Math.min(100, Number(limit) || 10));

            const filter = {};

            if(search?.trim){
                filter.status = search
            }

            const [enquire, total] = await Promise.all([
                Contact.find(filter)
                .sort({createdAt: -1})
                .skip((currentPage - 1) * perPage)
                .limit(perPage)
                .lean(),

            enquire.countDocuments(filter)
            ]);

            return res.status(200).json({success:true, count: enquire.length,
                 page: currentPage,
                 limit: perPage,
                 total,
                 totalPages: Math.ceil(total/perPage),
                 enquire
            })
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const updateEnquire = async (req, res) => {
    try{
        const {enquireId, status} = req.body;

        if(!enquireId?.trim()){
            return res.status(400).json({success:false, message: "Enquire Id is required."});
        }

        const enquire = await Contact.findByIdAndUpdate(enquireId, {status: stauts});

        if(!enquire){
            return res.status(200).json({success:true, message: "Status update successfully."});
        }
    }
    catch(err){
        return res.status(500).json({success:false, message:err.message})
    }
}

export const deleteEnquire = async (req, res) => {
    try{
        const {enquireId} = req.body;

        if(!enquireId?.trim()){
            return res.status(400).json({success:false, message: "Enquire Id is required."});
        }

        const enquire = await Contact.findByIdAndDelete(enquireId);

        if(!enquire){
            return res.status(404).json({success:false, message: "Enquire not found."});
        }

        return res.status(200).json({success:true, message: "Enquire delete successfully."});
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message});
    }
}