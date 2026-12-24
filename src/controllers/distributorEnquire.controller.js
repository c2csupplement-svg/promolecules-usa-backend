import DistributorContact from "../models/distributorContact.model.js";

export const distributorEnquire = async (req, res) => {
    try {
        const { name, contact, country, businessName, email, product, message } = req.body;

        if (!name?.trim() || !contact?.trim() || !country?.trim() || !businessName?.trim() || !email?.trim()) {
            return res.status(400).json({ success: false, message: "Send vlaue of all important fields." });
        }

        if (product.length === 0) {
            return res.status(400).json({ success: false, message: "Atleast one product select." });
        }

        const enquire = await DistributorContact.create({
            name: name?.trim(),
            contact: contact,
            country: country?.trim(),
            businessName: businessName?.trim(),
            email: email?.trim(),
            product: product,
            message: message ?? "",
            status: "processing"
        });

        if(!enquire){
            return res.status(500).json({success:false, message:"Something went wrong."})
        }

        return res.status(200).json({success:true, message: "Enquire submit successfully."});
    }
    catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
}

export const updateEnquire = async (req, res) => {
    try{
        const {enquireId, status} = req.body;

        if(!enquireId){
            return res.status(400).json({success:false, message: "Enquire Id is required."});
        }

        const enquire = await DistributorContact.findByIdAndUpdate(enquireId, {status: status});

        if(!enquire){
            return res.status(404).json({success:false, message: "Enquire not found"});
        }

        return res.status(200).json({success:true, message: "Enquire Status Update Successfully."});
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message});
    }
}

export const getEnquire = async (req, res) => {
    try {
        const { page = 1,
            limit = 10,
            search} = req.body;

            const currentPage = Math.max(1, Number(page) || 1);
            const perPage = Math.max(1, Math.min(100, Number(limit) || 10));

            const filter = {};

            if(search?.trim !== undefined){
                filter.name = search
            }

            console.log(filter)

            const [enquire, total] = await Promise.all([
                DistributorContact.find(filter)
                .sort({createdAt: -1})
                .skip((currentPage - 1) * perPage)
                .limit(perPage)
                .lean(),

            DistributorContact.countDocuments(filter)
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

export const deleteEnquire = async (req, res) => {
    try{
        const {enquireId} = req.body;

        if(!enquireId?.trim()){
            return res.status(400).json({success:false, message: "Enquire Id is required."});
        }

        const enquire = await DistributorContact.findByIdAndDelete(enquireId);

        if(!enquire){
            return res.status(404).json({success:false, message: "Enquire not found."});
        }

        return res.status(200).json({success:true, message: "Enquire delete successfully."});
    }
    catch(err){
        return res.status(500).json({success:false, message: err.message});
    }
}